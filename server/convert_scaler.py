import pickle
import json
import sys
import os

def convert_scaler_pickle_to_json(pickle_path, json_path):
    """Convert a sklearn StandardScaler pickle file to JSON format"""
    try:
        # Load the pickle file
        with open(pickle_path, 'rb') as f:
            scaler = pickle.load(f)
        
        # Extract the mean and scale parameters
        scaler_data = {
            'mean': scaler.mean_.tolist(),
            'scale': scaler.scale_.tolist()
        }
        
        # Write to JSON file
        with open(json_path, 'w') as f:
            json.dump(scaler_data, f, indent=2)
        
        print(f"Successfully converted {pickle_path} to {json_path}")
        print(f"Mean array length: {len(scaler.mean_)}")
        print(f"Scale array length: {len(scaler.scale_)}")
        return True
        
    except Exception as e:
        print(f"Error converting pickle to JSON: {e}")
        return False

if __name__ == "__main__":
    # Default paths
    pickle_path = "./ml/scaler.pkl"
    json_path = "./ml/scaler.json"
    
    # Allow command line arguments to override paths
    if len(sys.argv) > 1:
        pickle_path = sys.argv[1]
    if len(sys.argv) > 2:
        json_path = sys.argv[2]
    
    # Check if pickle file exists
    if not os.path.exists(pickle_path):
        print(f"Error: Pickle file {pickle_path} not found")
        sys.exit(1)
    
    # Convert the file
    success = convert_scaler_pickle_to_json(pickle_path, json_path)
    sys.exit(0 if success else 1)